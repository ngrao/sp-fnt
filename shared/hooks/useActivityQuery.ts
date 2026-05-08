'use client';
import { useQuery } from '@tanstack/react-query';
import { ActivityEntry } from '../store/useActivityStore';

export function useActivityQuery(
  tenantId: string | null,
  limit = 20,
  from?: string,
  to?: string,
  type?: string,
) {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

  return useQuery<ActivityEntry[]>({
    queryKey: ['activity', tenantId, limit, from, to, type],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('tenantId', tenantId!);
      params.set('limit', String(limit));
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      if (type) params.set('type', type);

      const res = await fetch(`${API_BASE_URL}/activity?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch activity');
      return res.json();
    },
    enabled: !!tenantId,
  });
}
