'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

export type TableDensity = 'comfortable' | 'compact' | 'condensed';

const STORAGE_KEY = 'tableDensity';
const VALID_DENSITIES: TableDensity[] = ['comfortable', 'compact', 'condensed'];

function getStoredDensity(): TableDensity {
  if (typeof window === 'undefined') return 'comfortable';
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && VALID_DENSITIES.includes(stored as TableDensity)) {
    return stored as TableDensity;
  }
  return 'comfortable';
}

type TableDensityContextType = {
  density: TableDensity;
  setDensity: (d: TableDensity) => void;
};

const TableDensityContext =
  createContext<TableDensityContextType | null>(null);

export function TableDensityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [density, setDensityState] =
    useState<TableDensity>(getStoredDensity);

  const setDensity = useCallback((d: TableDensity) => {
    setDensityState(d);
    localStorage.setItem(STORAGE_KEY, d);
  }, []);

  return (
    <TableDensityContext.Provider
      value={{ density, setDensity }}
    >
      {children}
    </TableDensityContext.Provider>
  );
}

export function useTableDensity() {
  const ctx = useContext(TableDensityContext);
  if (!ctx) {
    return { density: 'comfortable' as TableDensity, setDensity: () => {} };
  }
  return ctx;
}
