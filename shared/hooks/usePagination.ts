import { useState, useMemo } from "react";

export interface UsePaginationProps<T> {
    data: T[];
    initialPageSize?: number;
}

export interface UsePaginationReturn<T> {
    currentPage: number;
    rowsPerPage: number;
    totalRows: number;
    paginatedData: T[];
    setCurrentPage: (page: number) => void;
    setRowsPerPage: (rows: number) => void;
}

export function usePagination<T>({
    data,
    initialPageSize = 5
}: UsePaginationProps<T>): UsePaginationReturn<T> {
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(initialPageSize);

    const totalRows = data.length;

    const paginatedData = useMemo(() => {
        const startIndex = (currentPage - 1) * rowsPerPage;
        const endIndex = startIndex + rowsPerPage;
        return data.slice(startIndex, endIndex);
    }, [data, currentPage, rowsPerPage]);

    const handleRowsPerPageChange = (newRowsPerPage: number) => {
        setRowsPerPage(newRowsPerPage);
        setCurrentPage(1); // Reset to first page when changing page size
    };

    return {
        currentPage,
        rowsPerPage,
        totalRows,
        paginatedData,
        setCurrentPage,
        setRowsPerPage: handleRowsPerPageChange,
    };
}
