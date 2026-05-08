import React from "react";
import { BsChevronLeft, BsChevronRight, BsChevronDoubleLeft, BsChevronDoubleRight } from "react-icons/bs";

interface TablePaginationProps {
    currentPage: number;
    totalRows: number;
    rowsPerPage: number;
    onPageChange: (page: number) => void;
    onRowsPerPageChange: (rows: number) => void;
}

export default function TablePagination({
    currentPage,
    totalRows,
    rowsPerPage,
    onPageChange,
    onRowsPerPageChange,
}: TablePaginationProps) {
    const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
    const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
    const endRow = Math.min(currentPage * rowsPerPage, totalRows);

    const handleRowsPerPageChange = (newRowsPerPage: number) => {
        onRowsPerPageChange(newRowsPerPage);
        onPageChange(1); // Reset to first page when changing page size
    };

    return (
        <div className="flex justify-end items-center mt-3 gap-2">
            <button
                className="px-3 py-1 border border-gray-300 rounded text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
            >
                <BsChevronLeft className="text-xs" /> Previous
            </button>

            {/* Page numbers */}
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const pageNum = i + 1;
                return (
                    <button
                        key={pageNum}
                        className={`w-7 h-7 rounded text-xs font-medium ${currentPage === pageNum
                            ? 'bg-teal-500 text-white'
                            : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
                            }`}
                        onClick={() => onPageChange(pageNum)}
                    >
                        {pageNum}
                    </button>
                );
            })}

            <button
                className="px-3 py-1 border border-gray-300 rounded text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
            >
                Next <BsChevronRight className="text-xs" />
            </button>
        </div>
    );
}