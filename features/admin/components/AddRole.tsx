'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Checkbox } from "@/shared/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/shared/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/ui/select";

type Permission = {
  id: string;
  code: string;
};

const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'manage'] as const;

interface RolePermissionWithCode {
  roleId: string;
  permissionId: string;
  permission: { code: string };
}

interface Role {
  id: string;
  name: string;
  description: string;
  scope: string;
  assignedUsers: number;
  status: 'Active' | 'Inactive';
  createdAt?: string;
  permissions?: any;
  landingPage?: string;
}

type RoleCreateFormProps = {
  apiBase?: string;
  editSelectedRole: Role | null;
  onSuccess?: () => void;
};

export function RoleCreateForm({ apiBase, editSelectedRole, onSuccess }: RoleCreateFormProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tenantId = searchParams.get('tenantId') || '';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [scope, setScope] = useState('Contractor');
  const [status, setStatus] = useState('Active');
  const [landingPage, setLandingPage] = useState('dashboard');
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiUrl =
    apiBase || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  // load all permissions once
  useEffect(() => {
    const controller = new AbortController();
    setLoadingPerms(true);

    fetch(`${apiUrl}/auth/permissions`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: Permission[]) => setPermissions(data))
      .catch(() => {})
      .finally(() => setLoadingPerms(false));

    return () => controller.abort();
  }, [apiUrl]);

  useEffect(() => {
    if (!editSelectedRole || !editSelectedRole.id) return;

    setLandingPage(editSelectedRole.landingPage || 'dashboard');
    setName(editSelectedRole.name ?? '');
    setDescription(editSelectedRole.description ?? '');
    setScope(editSelectedRole.scope ?? 'Contractor');
    setStatus(editSelectedRole.status ?? 'Active');

    // permissions on role → codes
    console.log(editSelectedRole.permissions)
    let actions = []
    for(let module of Object.keys(editSelectedRole.permissions)) {
        
        for(let action of Object.keys(editSelectedRole.permissions[module])) {
            if(editSelectedRole.permissions[module][action]) {
                actions.push(module+"."+action)
            }
        }
    }
    setSelectedCodes(actions)
    // const codesFromRole =
    //   editSelectedRole.permissions?.map((rp: any) => rp.permission.code) ?? [];
    // setSelectedCodes(codesFromRole);
  }, [editSelectedRole]);

  // module → action → code
  const grid = useMemo(() => {
    const result: Record<
      string,
      Partial<Record<(typeof ACTIONS)[number], string>>
    > = {};
    for (const p of permissions) {
      const [module, action] = p.code.split('.');
      if (!module || !action) continue;
      if (!ACTIONS.includes(action as any)) continue;
      if (!result[module]) result[module] = {};
      result[module][action as (typeof ACTIONS)[number]] = p.code;
    }
    return result;
  }, [permissions]);

  const toggleCode = (code: string | undefined) => {
    if (!code) return;
    const [module, action] = code.split('.');

    setSelectedCodes((prev) => {
      if (prev.includes(code)) {
        // Unchecking: remove the code
        const next = prev.filter((c) => c !== code);

        // If unchecking "manage", just remove it
        if (action === 'manage') return next;

        // If unchecking a non-manage action, check if any other non-manage
        // actions are still selected for this module. If none, also remove manage.
        const manageCode = `${module}.manage`;
        const otherActionsExist = next.some(
          (c) => c.startsWith(`${module}.`) && c !== manageCode
        );
        if (!otherActionsExist) {
          return next.filter((c) => c !== manageCode);
        }
        return next;
      } else {
        // Checking: add the code and auto-select "manage" for this module
        const manageCode = grid[module]?.manage;
        const next = [...prev, code];
        if (action !== 'manage' && manageCode && !next.includes(manageCode)) {
          next.push(manageCode);
        }
        return next;
      }
    });
  };

  const toggleModule = (module: string) => {
    const actions = grid[module];
    if (!actions) return;
    const moduleCodes = Object.values(actions).filter(
      (c): c is string => !!c,
    );
    const allSelected = moduleCodes.every((c) => selectedCodes.includes(c));

    setSelectedCodes((prev) =>
      allSelected
        ? prev.filter((c) => !moduleCodes.includes(c)) // unselect all
        : Array.from(new Set([...prev, ...moduleCodes])), // select all
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!tenantId) {
      setError('Missing tenantId');
      return;
    }
    if (!name.trim()) {
      setError('Role name is required');
      return;
    }
    if (!selectedCodes.length) {
      setError('Select at least one permission');
      return;
    }

    setSubmitting(true);
    try {
      if(editSelectedRole && editSelectedRole.id) {
        const res = await fetch(`${apiUrl}/auth/updateRole/${editSelectedRole.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            name: name.trim(),
            description: description.trim() || undefined,
            permissionCodes: selectedCodes,
            scope,
            status,
            landingPage
          }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.message || 'Failed to create role');
        }

        onSuccess?.();
        router.push(`/admin/roles?tenantId=${tenantId}`);
      } else {
        const res = await fetch(`${apiUrl}/auth/createPermissions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            name: name.trim(),
            description: description.trim() || undefined,
            permissionCodes: selectedCodes,
            scope,
            status,
            landingPage
          }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.message || 'Failed to create role');
        }

        onSuccess?.();
        router.push(`/admin/roles?tenantId=${tenantId}`);
      }
      

      
    } catch (err: any) {
      setError(err.message || 'Failed to create role');
    } finally {
      setSubmitting(false);
    }
  };

  const selectAllValues = () => {
    console.log(grid)
    for(let module of Object.keys(grid)) {
        const actions = grid[module];
        if (!actions) return;
        const moduleCodes = Object.values(actions).filter(
        (c): c is string => !!c,
        );
        setSelectedCodes((prev) =>
            Array.from(new Set([...prev, ...moduleCodes]))
        );
    }
  }

  const unSelectAllValues = () => {
    console.log(grid)
    for(let module of Object.keys(grid)) {
        const actions = grid[module];
        if (!actions) return;
        const moduleCodes = Object.values(actions).filter(
        (c): c is string => !!c,
        );
        setSelectedCodes((prev) =>
            prev.filter((c) => !moduleCodes.includes(c))
        );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full mb-2">
      <div>
        <h1 className="text-2xl font-semibold"> {editSelectedRole?.id ? 'Edit' : 'Create'} role</h1>
        <p className="text-sm text-slate-500">
          Select which features this role can access.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Role basics */}
      <div className="grid gap-4 md:grid-cols-2 mt-6">
        <div className="space-y-1">
          <label className="text-sm font-medium">Role name</label>
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Supervisor"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Description</label>
          <input
            className="w-full rounded-md border px-3 py-2 text-sm"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                    Scope
                </label>
                <select
                    name="scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                >
                    <option>Select Scope</option>
                    <option value={'Contractor'}>
                        Contractor (this tenant only)
                    </option>
                    <option value={'Property admin'}>
                        {'Property admin'}
                    </option>
                </select>
            </div>
            <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                    Status
                </label>
                <select
                    name="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                >
                    <option>Select Status</option>
                    <option value={'Active'}>
                        Active
                    </option>
                    <option value={'Inactive'}>
                        {'Inactive'}
                    </option>
                </select>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide font-light mb-2">
                    Default Landing Page
                </label>
                <select
                    name="landingPage"
                    value={landingPage}
                    onChange={(e) => setLandingPage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                >
                    <option value="dashboard">dashboard</option>
                    {Object.entries(grid)
                      .filter(([module]) => module !== 'dashboard')
                      .map(([module]) => (
                        <option key={module} value={module}>{module}</option>
                      ))}
                </select>
            </div>
        </div>

      {/* Permissions matrix */}
      <div className="space-y-3">
        {/* <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Permissions</h2>
          {loadingPerms && (
            <span className="text-xs text-slate-500">Loading…</span>
          )}
        </div> */}
        <div className="mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0 mb-3">
                <h4 className="text-base font-bold text-gray-900">Resources & actions</h4>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <button
                        type="button"
                        className="shrink-0 w-full sm:w-auto"
                        style={{
                            border: '2px solid #F97316',
                            color: '#F97316',
                            backgroundColor: 'transparent',
                            padding: '6px 16px',
                            fontSize: '14px',
                            fontWeight: '500',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#fff7f0';
                            e.currentTarget.style.borderColor = '#EA580C';
                            e.currentTarget.style.color = '#EA580C';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.borderColor = '#F97316';
                            e.currentTarget.style.color = '#F97316';
                        }}
                        onClick={() => {
                            selectAllValues()
                        }}
                    >
                        Select all
                    </button>
                    <button
                        type="button"
                        className="shrink-0 w-full sm:w-auto"
                        style={{
                            border: '2px solid #F97316',
                            color: '#F97316',
                            backgroundColor: 'transparent',
                            padding: '6px 16px',
                            fontSize: '14px',
                            fontWeight: '500',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#fff7f0';
                            e.currentTarget.style.borderColor = '#EA580C';
                            e.currentTarget.style.color = '#EA580C';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.borderColor = '#F97316';
                            e.currentTarget.style.color = '#F97316';
                        }}
                        onClick={() => {
                            unSelectAllValues()
                        }}
                    >
                        Unselect all
                    </button>
                </div>
            </div>
            <p className="text-sm text-gray-700 mb-3" style={{ lineHeight: '1.6' }}>
                Tick which modules and actions belong to this role. You can refine later from role details.
            </p>
        </div>
        <div className="overflow-x-auto rounded-xl border bg-[#fff7ed]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                    key={"select"}
                    className="px-4 py-3 text-center font-medium border-b capitalize"
                  >
                    {'Select'}
                  </TableHead>
                <TableHead className="px-4 py-3 text-left font-medium border-b">
                  Module / feature
                </TableHead>

                {ACTIONS.map((action) => (
                  <TableHead
                    key={action}
                    className="px-4 py-3 text-center font-medium border-b capitalize"
                  >
                    {action}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(grid).map(([module, actions], rowIndex) => (
                <TableRow
                  key={module}
                  className={
                    rowIndex % 2 === 0 ? 'bg-orange-50/60' : 'bg-white'
                  }
                >
                  <TableCell className="px-4 py-3 border-b font-medium capitalize">
                    <Checkbox
                        checked={
                          (() => {
                            const moduleCodes = Object.values(actions).filter((c): c is string => !!c);
                            const allSelected = moduleCodes.length > 0 && moduleCodes.every((c) => selectedCodes.includes(c));
                            const someSelected = moduleCodes.some((c) => selectedCodes.includes(c));
                            return allSelected ? true : someSelected ? 'indeterminate' : false;
                          })()
                        }
                        onCheckedChange={() =>
                            toggleModule(module)
                        }
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3 border-b font-medium capitalize">
                    <button
                      type="button"
                      className="hover:underline"
                      onClick={() => toggleModule(module)}
                    >
                      {module.replace(/_/g, ' ')}
                    </button>
                  </TableCell>
                  {ACTIONS.map((action) => {
                    const code = actions[action];
                    const checked =
                      code && selectedCodes.includes(code);
                    return (
                      <TableCell
                        key={action}
                        className="px-4 py-3 border-b text-center"
                      >
                        {code ? (
                          <Checkbox
                            checked={checked ? checked : false}
                            onCheckedChange={() =>
                                toggleCode(code)
                            }
                        />
                        ) : (
                          <span className="text-xs text-slate-300">–</span>
                        )}
                      </TableCell>
                    );
                    return (
                      <td
                        key={action}
                        className="px-4 py-3 border-b text-center"
                      >
                        {code ? (
                          <button
                            type="button"
                            onClick={() => toggleCode(code)}
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                              checked
                                ? 'border-orange-500 bg-orange-500 text-white'
                                : 'border-orange-300 bg-transparent text-orange-500'
                            }`}
                          >
                            {checked ? '✓' : ''}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300">–</span>
                        )}
                      </td>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 mt-2">
        <button
          type="button"
          onClick={() => onSuccess?.()}
          className="px-4 py-2 rounded-md border text-sm text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-md bg-orange-500 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {submitting ? 'Creating…' : (editSelectedRole?.id ? 'Update' : 'Create role')}
        </button>
      </div>
    </form>
  );
}
