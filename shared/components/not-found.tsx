"use client";

import React from "react";
import { useRouter } from "next/navigation";

export default function NotFound() {
    const router = useRouter();

    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="max-w-md w-full text-center px-6 py-10 rounded-2xl shadow-sm bg-white border border-slate-200">
        <div className="flex justify-center mb-6">
            <div className="text-3xl font-bold">
                <span className="text-gray-600">Same</span>
                <span className="text-gray-900">Page</span>
            </div>
        </div>
                <h1 className="text-2xl font-semibold text-slate-900 mb-3">
                    This page is not available yet
                </h1>
                <p className="text-sm text-slate-600 mb-8">
                    The page you tried to access is either under development or does not
                    exist. If this should be available to you, please contact support.
                </p>
                <button
                    onClick={() => router.back()}
                    className="inline-flex items-center justify-center rounded-md font-medium h-10 px-4 text-white"
                    style={{
                        backgroundColor: '#828385'
                    }}
                    onMouseEnter={(e) => {
                        const target = e.currentTarget as HTMLButtonElement;
                        target.style.backgroundColor = '#6b7280';
                    }}
                    onMouseLeave={(e) => {
                        const target = e.currentTarget as HTMLButtonElement;
                        target.style.backgroundColor = '#828385';
                    }}
                >
                    Go Back
                </button>
            </div>
        </main>
    );
}
