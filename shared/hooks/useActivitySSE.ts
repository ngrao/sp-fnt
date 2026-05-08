'use client';
import { useEffect, useRef } from 'react';
import { useActivityStore, ActivityEntry } from '../store/useActivityStore';

export function useActivitySSE(tenantId: string | null) {
  const addEntry = useActivityStore((s) => s.addEntry);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!tenantId) return;

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    const url = `${API_BASE_URL}/activity/stream?tenantId=${tenantId}`;

    const es = new EventSource(url);
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const entry: ActivityEntry = JSON.parse(event.data);
        addEntry(entry);
      } catch { /* ignore parse errors */ }
    };

    es.onerror = () => {
      es.close();
      // Reconnect after 5s
      setTimeout(() => {
        if (esRef.current === es) {
          esRef.current = null;
        }
      }, 5000);
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [tenantId, addEntry]);
}
