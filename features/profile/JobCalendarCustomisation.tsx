'use client';
import React, { useState, useEffect } from 'react';
import { CalendarDays, Loader2, Check } from 'lucide-react';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';

interface JobSettings {
  defaultView: string;
  resizeCalendarTo: string;
  limitJobsPerDay: string;
  mapDateRange: string;
  numberOfTeams: string;
  teamsButtonLabel: string;
  showNotesSymbolFor: string;
  workHoursFrom: string;
  workHoursTo: string;
  workWeek: string;
  showCall: string;
  showConfirm: string;
  showExtras: string;
  showFieldNotes: string;
  showItems: string;
  showKey: string;
  showMustBeDone: string;
  whenSearching: string;
  alertsSentOutTime: string;
  ccAlertsEmail: string;
  limitCalendarLoadValue: number;
  limitCalendarLoadUnit: string;
  defaultJobLengthMinutes: number;
  showSubContractedJobs: string;
  useHoursAutoCalculate: string;
  useJobCalendarAs: string;
}

const DEFAULTS: JobSettings = {
  defaultView: 'Week View',
  resizeCalendarTo: '15 minutes segments',
  limitJobsPerDay: '',
  mapDateRange: 'Today',
  numberOfTeams: '3',
  teamsButtonLabel: '',
  showNotesSymbolFor: 'This visit only notes',
  workHoursFrom: 'Midnight',
  workHoursTo: 'Midnight',
  workWeek: '5 Day Week (Mon-Fri)',
  showCall: 'Yes',
  showConfirm: 'Yes',
  showExtras: 'Yes',
  showFieldNotes: 'Yes',
  showItems: 'Yes',
  showKey: 'Yes',
  showMustBeDone: 'Yes',
  whenSearching: 'Skip to the next visit and open it',
  alertsSentOutTime: '08:00',
  ccAlertsEmail: '',
  limitCalendarLoadValue: 1,
  limitCalendarLoadUnit: 'month',
  defaultJobLengthMinutes: 35,
  showSubContractedJobs: 'No',
  useHoursAutoCalculate: 'Yes',
  useJobCalendarAs: 'as a list',
};

export default function JobCalendarCustomisation({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const setJobSettings = useTenantSettingsStore((s) => s.setJobSettings);

  const [settings, setSettings] = useState<JobSettings>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const loadSettings = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/job-settings`);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          const merged = { ...DEFAULTS, ...data };
          setSettings(merged);
          setJobSettings(merged as any);
        }
      }
    } catch {
      // silently fail — keep defaults
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [tenantId]);

  const handleSave = async () => {
    if (!tenantId) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/job-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const data = await res.json();
        const merged = data ? { ...DEFAULTS, ...data } : null;
        if (merged) {
          setSettings(merged);
          setJobSettings(merged as any);
        }
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch {
      // silently fail
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof JobSettings, value: string | number) =>
    setSettings(prev => ({ ...prev, [key]: value }));

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center gap-2 text-gray-400">
        <Loader2 size={14} className="animate-spin" />
        <span className="text-sm">Loading settings…</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <CalendarDays size={15} className="text-blue-500" />
        <h2 className="text-sm font-semibold text-gray-700">Job Calendar Customisation</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* LEFT COLUMN */}
        <div className="space-y-8">

          <Section title="Interface">
            <Field label="Default View">
              <select value={settings.defaultView} onChange={e => set('defaultView', e.target.value)} className={cls}>
                {['Week View', 'Month View', 'Day View'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Resize Calendar to">
              <select value={settings.resizeCalendarTo} onChange={e => set('resizeCalendarTo', e.target.value)} className={cls}>
                {['15 minutes segments', '30 minutes segments', '1 hour segments'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Limit number of visible jobs per day in month view to">
              <input
                type="text"
                value={settings.limitJobsPerDay}
                onChange={e => set('limitJobsPerDay', e.target.value)}
                placeholder="Unlimited"
                className={cls}
              />
            </Field>

            <Field label="Map Date Range">
              <select value={settings.mapDateRange} onChange={e => set('mapDateRange', e.target.value)} className={cls}>
                {['Today', 'This Week', 'This Month'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Number of Teams to show at a time">
              <select value={settings.numberOfTeams} onChange={e => set('numberOfTeams', e.target.value)} className={cls}>
                {['3', '6', '9', '12'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Redefine 'Teams' Button as">
              <input
                type="text"
                value={settings.teamsButtonLabel}
                onChange={e => set('teamsButtonLabel', e.target.value)}
                placeholder="Teams"
                className={cls}
              />
            </Field>

            <Field label="Show Notes Symbol for">
              <select value={settings.showNotesSymbolFor} onChange={e => set('showNotesSymbolFor', e.target.value)} className={cls}>
                {['This visit only notes', 'All notes'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Work Hours">
              <div className="flex items-center gap-2">
                <select value={settings.workHoursFrom} onChange={e => set('workHoursFrom', e.target.value)} className={`flex-1 ${cls}`}>
                  {['Midnight', '6 AM', '7 AM', '8 AM'].map(o => <option key={o}>{o}</option>)}
                </select>
                <span className="text-xs text-gray-400 shrink-0">to</span>
                <select value={settings.workHoursTo} onChange={e => set('workHoursTo', e.target.value)} className={`flex-1 ${cls}`}>
                  {['Midnight', '6 PM', '8 PM', '10 PM'].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
            </Field>

            <Field label="Work Week">
              <select value={settings.workWeek} onChange={e => set('workWeek', e.target.value)} className={cls}>
                {['5 Day Week (Mon-Fri)', '6 Day Week', '7 Day Week'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>
          </Section>

          <Section title="Lightbox">
            {(
              [
                ['showCall', "Show 'Call'"],
                ['showConfirm', "Show 'Confirm'"],
                ['showExtras', "Show 'Extras'"],
                ['showFieldNotes', "Show 'Field Notes'"],
                ['showItems', "Show 'Items'"],
                ['showKey', "Show 'Key'"],
                ['showMustBeDone', "Show 'Must be done at this time'"],
              ] as [keyof JobSettings, string][]
            ).map(([key, label]) => (
              <Field key={key} label={label}>
                <select value={settings[key] as string} onChange={e => set(key, e.target.value)} className={cls}>
                  {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
                </select>
              </Field>
            ))}
          </Section>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-8">

          <Section title="Search">
            <Field label="When Searching">
              <select value={settings.whenSearching} onChange={e => set('whenSearching', e.target.value)} className={cls}>
                <option>Skip to the next visit and open it</option>
              </select>
            </Field>
          </Section>

          <Section title="System">
            <Field label="Alerts should be sent out">
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={settings.alertsSentOutTime}
                  onChange={e => set('alertsSentOutTime', e.target.value)}
                  className={`w-36 ${cls}`}
                />
                <span className="text-xs text-gray-400">daily</span>
              </div>
            </Field>

            <Field label="Cc job alerts to the following email address(es)">
              <input
                type="text"
                value={settings.ccAlertsEmail}
                onChange={e => set('ccAlertsEmail', e.target.value)}
                placeholder="email@example.com"
                className={cls}
              />
            </Field>

            <Field label="Limit job calendar to load">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={settings.limitCalendarLoadValue}
                  onChange={e => set('limitCalendarLoadValue', parseInt(e.target.value) || 1)}
                  className={`w-20 text-right ${cls}`}
                />
                <select value={settings.limitCalendarLoadUnit} onChange={e => set('limitCalendarLoadUnit', e.target.value)} className={cls}>
                  {['month', 'week'].map(o => <option key={o}>{o}</option>)}
                </select>
                <span className="text-xs text-gray-400 shrink-0">at a time</span>
              </div>
            </Field>

            <Field label="Set the default length of each job">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={settings.defaultJobLengthMinutes}
                  onChange={e => set('defaultJobLengthMinutes', parseInt(e.target.value) || 1)}
                  className={`w-24 text-right ${cls}`}
                />
                <span className="text-xs text-gray-400">minutes</span>
              </div>
            </Field>

            <Field label="Should sub-contracted jobs be shown throughout the Calendar">
              <select value={settings.showSubContractedJobs} onChange={e => set('showSubContractedJobs', e.target.value)} className={cls}>
                {['No', 'Yes'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Use hours to auto-calculate the end time">
              <select value={settings.useHoursAutoCalculate} onChange={e => set('useHoursAutoCalculate', e.target.value)} className={cls}>
                {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Use the Job Calendar">
              <select value={settings.useJobCalendarAs} onChange={e => set('useJobCalendarAs', e.target.value)} className={cls}>
                {['as a list', 'calendar'].map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>
          </Section>

        </div>
      </div>

      {/* Save */}
      <div className="flex justify-end mt-8 pt-6 border-t border-gray-100">
        <button
          onClick={handleSave}
          disabled={saving || !tenantId}
          className="flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? (
            <><Loader2 size={13} className="animate-spin" /> Saving…</>
          ) : saved ? (
            <><Check size={13} /> Saved</>
          ) : (
            'Save Calendar Settings'
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────────────── */

const cls = 'text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white w-full';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide border-b border-gray-100 pb-1">
        {title}
      </p>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}
