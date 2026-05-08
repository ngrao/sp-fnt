"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Bell, Search, HelpCircle, Menu } from "lucide-react";

interface TopNavBarProps {
  isMobile?: boolean;
  onMobileMenuToggle?: () => void;
  sidebarCollapsed?: boolean;
}

export default function TopNavBar({ isMobile = false, onMobileMenuToggle, sidebarCollapsed = false }: TopNavBarProps) {
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {});

  return (
    <header className={`bg-white border-b border-gray-200 px-6 py-4 shrink-0`}>
      <div className="flex items-center justify-between">
        {/* Left side - Logo and Title */}
        <div className="flex items-center">
          {/* Mobile menu button */}
          {isMobile && (
            <Button variant="ghost" size="sm" className="mr-3 md:hidden" onClick={onMobileMenuToggle}>
              <Menu className="w-4 h-4" />
            </Button>
          )}

          {/* Title */}
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Dashboard <span className="text-gray-500 font-normal text-base">| Platform Admin</span>
            </h1>
          </div>
        </div>

        {/* Right side - Search and Actions */}
        <div className="flex items-center space-x-3">
          {/* Notifications */}
          <Button variant="ghost" size="sm" className="relative">
            <Bell className="w-5 h-5 text-gray-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </Button>

          {/* Help */}
          <Button variant="ghost" size="sm">
            <div className="w-5 h-5 bg-gray-400 rounded-full flex items-center justify-center">
              <span className="text-xs text-white font-bold">?</span>
            </div>
          </Button>

          {/* Search - Positioned at the far right */}
          <div className="relative ml-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64 h-9"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
