'use client';
import { useState, useEffect } from 'react';
import { useUserStore } from '../store/useUserStore';

/**
 * Maps permission module codes to activity types.
 * e.g. if user has "job.manage" or "job.view", they can see 'job' activities.
 */
const ACTIVITY_TYPE_PERMISSION_MAP: Record<string, string> = {
  job: 'job',
  quote: 'quote',
  roster: 'roster',
  invoice: 'invoice',
  user: 'user',
};

export function usePermissions(tenantId: string | null) {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useUserStore((s) => s.user);

  useEffect(() => {
    if (!tenantId) {
      setPermissions([]);
      setLoading(false);
      return;
    }

    const fetchPermissions = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
        const accessToken = localStorage.getItem('accessToken');
        const res = await fetch(`${apiUrl}/auth/get-permissions?tenantId=${tenantId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (res.ok) {
          const { permissions: perms } = await res.json();
          setPermissions(perms || []);
        } else {
          setPermissions([]);
        }
      } catch {
        setPermissions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, [tenantId]);

  /**
   * Returns the activity types the current user is allowed to see.
   * Super admins see all types. Other users see types based on their module permissions.
   */
  const allowedActivityTypes = (): string[] => {
    // Super admin sees everything
    if (user?.isSuperAdmin) {
      return Object.values(ACTIVITY_TYPE_PERMISSION_MAP);
    }

    const allowed: string[] = [];
    for (const [module, activityType] of Object.entries(ACTIVITY_TYPE_PERMISSION_MAP)) {
      // Check if user has any permission for this module (view, manage, create, edit, etc.)
      const hasAnyPermission = permissions.some((p) => p.startsWith(`${module}.`));
      if (hasAnyPermission) {
        allowed.push(activityType);
      }
    }

    return allowed.length > 0 ? allowed : [];
  };

  return { permissions, loading, allowedActivityTypes };
}
