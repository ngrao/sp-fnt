'use client';
import React, { useState, useEffect } from 'react';
import { CalendarRange, Loader2, Check } from 'lucide-react';

interface RosterSettings {
  autoAssignRoles: string;
  genericRoleName: string;
  limitRosterLoadValue: number;
  limitRosterLoadUnit: string;
  limitVisibleEmployeesPerDay: string;
  defaultRosterLengthMinutes: number;
  showCompanyEmailAsEmployee: string;
  useHoursAutoCalculate: string;
  useJobTitleOrRoles: string;
  useRosterAs: string;
}

const DEFAULTS: RosterSettings = {
  autoAssignRoles: 'Yes',
  genericRoleName: '',
  limitRosterLoadValue: 1,
  limitRosterLoadUnit: 'month',
  limitVisibleEmployeesPerDay: '',
  defaultRosterLengthMinutes: 35,
  showCompanyEmailAsEmployee: 'Yes',
  useHoursAutoCalculate: 'Yes',
  useJobTitleOrRoles: 'Role',
  useRosterAs: 'based on times',
};

export default function RosterCustomisation({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [settings, setSettings] = useState<RosterSettings>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/roster-settings`);
        if (res.ok) {
          const data = await res.json();
          if (data) setSettings({ ...DEFAULTS, ...data });
        }
      } catch { /* silently fail */ } finally { setLoading(false); }
    };
    load();
  }, [tenantId]);

  const handleSave = async () => {
    if (!tenantId) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/roster-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    } catch { /* silently fail */ } finally { setSaving(false); }
  };

  const set = (key: keyof RosterSettings, value: string | number) =>
    setSettings(prev => ({ ...prev, [key]: value }));

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center gap-2 text-gray-400">
        <Loader2 size={14} className="animate-spin" /><span className="text-sm">Loading settings…</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center gap-2 mb-6">
        <CalendarRange size={15} className="text-blue-500" />
        <h2 className="text-sm font-semibold text-gray-700">Roster Customisation</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* LEFT */}
        <div className="space-y-4">
          <Field label="Auto-assign the roles?">
            <select value={settings.autoAssignRoles} onChange={e => set('autoAssignRoles', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Generic Role Name">
            <input type="text" value={settings.genericRoleName}
              onChange={e => set('genericRoleName', e.target.value)}
              placeholder="Gardener"
              className={cls} />
          </Field>

          <Field label="Limit roster to load">
            <div className="flex items-center gap-2">
              <input type="number" min={1} value={settings.limitRosterLoadValue}
                onChange={e => set('limitRosterLoadValue', parseInt(e.target.value) || 1)}
                className={`w-20 text-right ${cls}`} />
              <select value={settings.limitRosterLoadUnit} onChange={e => set('limitRosterLoadUnit', e.target.value)} className={cls}>
                {['month', 'week'].map(o => <option key={o}>{o}</option>)}
              </select>
              <span className="text-xs text-gray-400 shrink-0">at a time</span>
            </div>
          </Field>

          <Field label="Limit number of visible employees per day in month view to">
            <input type="text" value={settings.limitVisibleEmployeesPerDay}
              onChange={e => set('limitVisibleEmployeesPerDay', e.target.value)}
              placeholder="Unlimited"
              className={cls} />
          </Field>

          <Field label="Set the default length of each roster">
            <div className="flex items-center gap-2">
              <input type="number" min={1} value={settings.defaultRosterLengthMinutes}
                onChange={e => set('defaultRosterLengthMinutes', parseInt(e.target.value) || 1)}
                className={`w-24 text-right ${cls}`} />
              <span className="text-xs text-gray-400">minutes</span>
            </div>
          </Field>
        </div>

        {/* RIGHT */}
        <div className="space-y-4">
          <Field label="Show company email address as employee in the roster">
            <select value={settings.showCompanyEmailAsEmployee} onChange={e => set('showCompanyEmailAsEmployee', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Use hours to auto-calculate the end time">
            <select value={settings.useHoursAutoCalculate} onChange={e => set('useHoursAutoCalculate', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Use Job Title or Assign Roles within each team">
            <select value={settings.useJobTitleOrRoles} onChange={e => set('useJobTitleOrRoles', e.target.value)} className={cls}>
              {['Role', 'Job Title'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Use the Roster">
            <select value={settings.useRosterAs} onChange={e => set('useRosterAs', e.target.value)} className={cls}>
              {['based on times', 'as a list'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>
        </div>
      </div>

      <div className="flex justify-end mt-8 pt-6 border-t border-gray-100">
        <button onClick={handleSave} disabled={saving || !tenantId}
          className="flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
            : saved ? <><Check size={13} /> Saved</>
            : 'Save Roster Settings'}
        </button>
      </div>
    </div>
  );
}

const cls = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}
