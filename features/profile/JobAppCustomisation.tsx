'use client';
import React, { useState, useEffect } from 'react';
import { Smartphone, Loader2, Check } from 'lucide-react';

interface JobAppSettings {
  autoHidePhotos: string;
  baseHourlyRate: string;
  enableAutoLogout: string;
  enforceLocationTracking: string;
  invoiceFromApp: string;
  jobAppAdmin: string;
  overdueInvoiceEmailDays: string;
  newContactsEmailTo: string;
  newSuggestionsEmailTo: string;
  setDefaultTimesToMidnight: string;
  useContactsForOverdueEmails: string;
}

const DEFAULTS: JobAppSettings = {
  autoHidePhotos: 'No',
  baseHourlyRate: '',
  enableAutoLogout: 'Yes',
  enforceLocationTracking: 'No',
  invoiceFromApp: 'No',
  jobAppAdmin: '',
  overdueInvoiceEmailDays: '',
  newContactsEmailTo: '',
  newSuggestionsEmailTo: '',
  setDefaultTimesToMidnight: 'Yes',
  useContactsForOverdueEmails: 'Yes',
};

export default function JobAppCustomisations({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [settings, setSettings] = useState<JobAppSettings>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // ── Load ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/job-app-settings`);
        if (res.ok) {
          const data = await res.json();
          if (data) setSettings({ ...DEFAULTS, ...data });
        }
      } catch {
        // silently fail — keep defaults
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  // ── Save ──────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!tenantId) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/job-app-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch {
      // silently fail
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof JobAppSettings, value: string) =>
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
        <Smartphone size={15} className="text-blue-500" />
        <h2 className="text-sm font-semibold text-gray-700">Job App Customisations</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* LEFT COLUMN */}
        <div className="space-y-4">

          <Field label="Auto hide photos uploaded from the Calendar">
            <select value={settings.autoHidePhotos} onChange={e => set('autoHidePhotos', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Base hourly rate">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={settings.baseHourlyRate}
                onChange={e => set('baseHourlyRate', e.target.value)}
                placeholder="0.00"
                className={`pl-7 text-right ${cls}`}
              />
            </div>
          </Field>

          <Field label="Enable Job App auto logout?">
            <select value={settings.enableAutoLogout} onChange={e => set('enableAutoLogout', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Enforce Job App location tracking?">
            <select value={settings.enforceLocationTracking} onChange={e => set('enforceLocationTracking', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Invoice from the Job App">
            <select value={settings.invoiceFromApp} onChange={e => set('invoiceFromApp', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Job App Admin">
            <input
              type="text"
              value={settings.jobAppAdmin}
              onChange={e => set('jobAppAdmin', e.target.value)}
              placeholder="Admin name or email"
              className={cls}
            />
          </Field>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-4">

          <Field label="Number of days between each automated overdue invoice email notice">
            <input
              type="number"
              min="1"
              value={settings.overdueInvoiceEmailDays}
              onChange={e => set('overdueInvoiceEmailDays', e.target.value)}
              placeholder="7"
              className={`text-right ${cls}`}
            />
          </Field>

          <Field label="Send an email when new contacts are added through the Job App to">
            <input
              type="email"
              value={settings.newContactsEmailTo}
              onChange={e => set('newContactsEmailTo', e.target.value)}
              placeholder="email@example.com"
              className={cls}
            />
          </Field>

          <Field label="Send an email when new suggestions are added through the Job App to">
            <input
              type="email"
              value={settings.newSuggestionsEmailTo}
              onChange={e => set('newSuggestionsEmailTo', e.target.value)}
              placeholder="email@example.com"
              className={cls}
            />
          </Field>

          <Field label="Set Job App times to default as 00:00">
            <select value={settings.setDefaultTimesToMidnight} onChange={e => set('setDefaultTimesToMidnight', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Should the contacts list be used to generate the email addresses for overdue invoices?">
            <select value={settings.useContactsForOverdueEmails} onChange={e => set('useContactsForOverdueEmails', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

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
            'Save Job App Settings'
          )}
        </button>
      </div>
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────────────── */

const cls = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}
